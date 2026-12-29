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
var PHONE_MAX = 767;
var pageScript = await readFile(new URL("./inspect-page.js", import.meta.url), "utf8");
var inspect = (isPhone) => `(() => { ${pageScript}
return unshout.inspectPage({ isPhone: ${isPhone} }); })()`;
var SAME_IN_BOTH = {
  level: "error",
  rule: "A27",
  where: "html",
  message: "The page looks the same in light and dark mode, it does not follow the device"
};
function readColors() {
  return [...document.querySelectorAll("html, body, body *")].map((element) => getComputedStyle(element)).map(({ color, backgroundColor }) => `${color}${backgroundColor}`).join();
}
async function checkWidth(browser2, options2, width) {
  const isPhone = width <= PHONE_MAX;
  const context = await browser2.newContext({
    viewport: { width, height: isPhone ? 800 : 900 },
    hasTouch: isPhone,
    isMobile: isPhone,
    colorScheme: "light"
  });
  try {
    const page = await context.newPage();
    await page.goto(options2.target, { waitUntil: "load", timeout: 3e4 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    for (const { selector, text } of options2.steps) {
      const element = page.locator(selector).first();
      if (text === void 0) {
        await element.click({ timeout: 5e3 });
      } else {
        await element.fill(text, { timeout: 5e3 });
        await element.blur();
      }
      await page.waitForTimeout(400);
    }
    const results = [];
    const looks = [];
    for (const scheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.waitForTimeout(400);
      if (options2.shots) {
        mkdirSync(options2.shots, { recursive: true });
        await page.screenshot({ path: join2(options2.shots, `${width}-${scheme}.png`), fullPage: options2.steps.length === 0 });
      }
      results.push({ width, scheme, findings: await page.evaluate(inspect(isPhone)) });
      looks.push(await page.evaluate(readColors));
    }
    if (looks[0] === looks[1]) results[0].findings.push(SAME_IN_BOTH);
    return results;
  } finally {
    await context.close();
  }
}

// src/checker/options.ts
import { statSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL as pathToFileURL2 } from "node:url";
import { parseArgs } from "node:util";
var USAGE = 'usage: node check.mjs <url or file.html> [--widths 320,375,768,1440] [--click "<selector>"] [--type "<selector> => <text>"] [--shots <folder>] [--json]';
function parse() {
  try {
    return parseArgs({
      tokens: true,
      allowPositionals: true,
      options: {
        widths: { type: "string", default: "320,375,768,1440" },
        click: { type: "string", multiple: true, default: [] },
        type: { type: "string", multiple: true, default: [] },
        shots: { type: "string" },
        json: { type: "boolean", default: false }
      }
    });
  } catch (error) {
    return fail(`${messageOf(error)}
${USAGE}`);
  }
}
function readOptions() {
  const parsed = parse();
  const [input] = parsed.positionals;
  if (!input) fail(USAGE);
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
  const isFile = statSync(input, { throwIfNoEntry: false })?.isFile();
  if (!isFile && !/^https?:\/\//i.test(input)) fail(`"${input}" is not a file or an http(s) URL`);
  return { ...parsed.values, steps, widths, target: isFile ? pathToFileURL2(resolve(input)).href : input };
}

// src/checker/report.ts
function merge(results) {
  const merged = /* @__PURE__ */ new Map();
  for (const { width, scheme, findings: findings2 } of results) {
    for (const finding of findings2) {
      const key = `${finding.rule}|${finding.where}`;
      const entry = merged.get(key) ?? { ...finding, widths: [], schemes: [] };
      merged.set(key, entry);
      if (!entry.widths.includes(width)) entry.widths.push(width);
      if (!entry.schemes.includes(scheme)) entry.schemes.push(scheme);
    }
  }
  return [...merged.values()].sort((a, b) => a.level.localeCompare(b.level) || a.rule.localeCompare(b.rule));
}
function print(findings2) {
  for (const { level, rule, where, message, widths, schemes } of findings2) {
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
  const results = await Promise.all(options.widths.map((width) => checkWidth(browser, options, width)));
  findings = merge(results.flat());
} catch (error) {
  await browser.close();
  fail(`Could not check the page: ${messageOf(error)}`);
}
await browser.close();
var errors = findings.filter((finding) => finding.level === "error").length;
if (options.json) {
  console.log(JSON.stringify({ target: options.target, widths: options.widths, findings }, null, 2));
} else {
  print(findings);
  console.log(`${errors} errors, ${findings.length - errors} warnings`);
}
process.exitCode = errors > 0 ? 1 : 0;
