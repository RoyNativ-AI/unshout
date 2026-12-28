import { createRequire } from "node:module";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { inspectPage } from "./inspect-page.mjs";

const USAGE =
  'usage: node check.mjs <url or file.html> [--widths 320,375,768,1440] [--click "<selector>"] [--type "<selector> => <text>"] [--shots <folder>] [--json]';
const PHONE_MAX = 767;

function fail(message) {
  console.error(message);
  process.exit(2);
}

function readOptions() {
  let parsed;
  try {
    parsed = parseArgs({
      tokens: true,
      allowPositionals: true,
      options: {
        widths: { type: "string", default: "320,375,768,1440" },
        click: { type: "string", multiple: true, default: [] },
        type: { type: "string", multiple: true, default: [] },
        shots: { type: "string" },
        json: { type: "boolean", default: false },
      },
    });
  } catch (error) {
    fail(`${error.message}\n${USAGE}`);
  }
  const [input] = parsed.positionals;
  if (!input) fail(USAGE);
  const widths = parsed.values.widths.split(",").map(Number);
  if (widths.some((width) => !Number.isInteger(width) || width < 200)) {
    fail("--widths needs whole numbers of at least 200, like 375,1440");
  }
  // Clicks and typing run in the order they were written.
  const steps = parsed.tokens
    .filter(({ kind, name }) => kind === "option" && (name === "click" || name === "type"))
    .map(({ name, value }) => {
      if (name === "click") return { selector: value };
      const [selector, text, ...rest] = value.split(" => ");
      if (text === undefined || rest.length) fail('--type needs "<selector> => <text>"');
      return { selector, text };
    });
  const isFile = statSync(input, { throwIfNoEntry: false })?.isFile();
  if (!isFile && !/^https?:\/\//i.test(input)) fail(`"${input}" is not a file or an http(s) URL`);
  return { ...parsed.values, steps, widths, target: isFile ? pathToFileURL(resolve(input)).href : input };
}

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
  // Chrome sometimes quits while starting when several copies start together, so it gets a second try.
  return start().catch(async () => {
    await new Promise((done) => setTimeout(done, 1_000));
    return start();
  });
}

const SAME_IN_BOTH = {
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

async function checkWidth(browser, options, width) {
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
    const results = [];
    const looks = [];
    for (const scheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.waitForTimeout(400);
      if (options.shots) {
        mkdirSync(options.shots, { recursive: true });
        await page.screenshot({ path: join(options.shots, `${width}-${scheme}.png`), fullPage: options.steps.length === 0 });
      }
      results.push({ width, scheme, findings: await page.evaluate(inspectPage, { isPhone }) });
      looks.push(await page.evaluate(readColors));
    }
    if (looks[0] === looks[1]) results[0].findings.push(SAME_IN_BOTH);
    return results;
  } finally {
    await context.close();
  }
}

function merge(results) {
  const merged = new Map();
  for (const { width, scheme, findings } of results) {
    for (const finding of findings) {
      const key = `${finding.rule}|${finding.where}`;
      if (!merged.has(key)) merged.set(key, { ...finding, widths: [], schemes: [] });
      const entry = merged.get(key);
      if (!entry.widths.includes(width)) entry.widths.push(width);
      if (!entry.schemes.includes(scheme)) entry.schemes.push(scheme);
    }
  }
  return [...merged.values()].sort((a, b) => a.level.localeCompare(b.level) || a.rule.localeCompare(b.rule));
}

const options = readOptions();
const browser = await launch(await loadChromium()).catch((error) => fail(`Could not start the browser: ${error.message}`));
let findings;
try {
  const results = await Promise.all(
    options.widths.map((width) => checkWidth(browser, options, width)),
  );
  findings = merge(results.flat());
} catch (error) {
  await browser.close();
  fail(`Could not check the page: ${error.message}`);
}
await browser.close();

const errors = findings.filter((finding) => finding.level === "error").length;
if (options.json) {
  console.log(JSON.stringify({ target: options.target, widths: options.widths, findings }, null, 2));
} else {
  for (const { level, rule, where, message, widths, schemes } of findings) {
    const mode = schemes.length === 1 && rule !== "A27" ? `, ${schemes[0]} mode only` : "";
    console.log(`${level.padEnd(7)} ${rule.padEnd(4)} ${message}\n             at ${where} [${widths.join(", ")}${mode}]`);
  }
  console.log(`${errors} errors, ${findings.length - errors} warnings`);
}
process.exitCode = errors > 0 ? 1 : 0;
