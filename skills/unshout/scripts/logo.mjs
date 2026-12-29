// src/logo.ts
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";

// src/shared/errors.ts
var messageOf = (error) => error instanceof Error ? error.message : String(error);
function fail(message) {
  console.error(message);
  process.exit(2);
}

// src/logo.ts
var USAGE = "usage: node logo.mjs <company> [<company> ...] [--out <folder>]";
var LIST = "https://api.svgl.app";
var SECOND = "https://cdn.jsdelivr.net/gh/gilbarbara/logos@main/logos";
var TIMEOUT = 2e4;
var SHORT_NAMES = {
  aws: "amazon web services",
  gcp: "google cloud",
  azure: "microsoft azure",
  x: "x (formerly twitter)",
  claude: "claude ai"
};
var plain = (name) => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
var fileName = (name) => plain(name).replaceAll(" ", "-");
async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response;
}
async function downloadSvg(url) {
  const svg = await (await download(url))?.text();
  if (!svg) return null;
  if (!/<svg[\s>]/i.test(svg)) throw new Error(`${url} is not an SVG`);
  if (/<script|<foreignObject|<iframe|javascript:|\son\w+\s*=/i.test(svg)) throw new Error(`${url} contains code, so it was not saved`);
  return svg;
}
function findInList(list, company) {
  const wanted = plain(SHORT_NAMES[plain(company)] ?? company);
  const match = list.find(({ title }) => plain(title) === wanted);
  if (!match) return null;
  const { route } = match;
  return typeof route === "string" ? { light: route, dark: route } : route;
}
async function getLogo(list, company) {
  const found = findInList(list, company);
  if (found) {
    const light = await downloadSvg(found.light);
    const dark = found.dark === found.light ? null : await downloadSvg(found.dark);
    if (light) return { source: "svgl.app", light, dark };
  }
  for (const name of [`${fileName(company)}-icon`, fileName(company)]) {
    const light = await downloadSvg(`${SECOND}/${name}.svg`);
    if (light) return { source: "gilbarbara/logos", light, dark: null };
  }
  return null;
}
var WIDE = 1.6;
function notesFor({ light, dark }) {
  const [, , width, height] = /viewBox="([^"]+)"/i.exec(light)?.[1].trim().split(/[\s,]+/).map(Number) ?? [];
  const notes = [];
  if (width / height > WIDE) notes.push("a wide logo with the full name, small in a square");
  if (!dark) notes.push("one file for both modes, look at it on a dark background");
  return notes.length ? ` (${notes.join("; ")})` : "";
}
async function save(list, company, folder) {
  const logo = await getLogo(list, company);
  if (!logo) return { company, saved: false, message: "not found, take it from the company's brand page" };
  const name = fileName(company);
  const files = logo.dark ? { [`${name}-light.svg`]: logo.light, [`${name}-dark.svg`]: logo.dark } : { [`${name}.svg`]: logo.light };
  await Promise.all(Object.entries(files).map(([file, svg]) => writeFile(join(folder, file), svg)));
  return { company, saved: true, message: `${Object.keys(files).join(", ")} from ${logo.source}${notesFor(logo)}` };
}
function readOptions() {
  try {
    const parsed = parseArgs({ allowPositionals: true, options: { out: { type: "string", default: "logos" } } });
    if (parsed.positionals.some((name) => !plain(name))) throw new Error("A company name is empty");
    return parsed;
  } catch (error) {
    return fail(`${messageOf(error)}
${USAGE}`);
  }
}
var options = readOptions();
if (options.positionals.length === 0) fail(USAGE);
try {
  const answer = await download(LIST);
  if (!answer) throw new Error(`${LIST} was not found`);
  const list = await answer.json();
  await mkdir(options.values.out, { recursive: true });
  const results = await Promise.all(options.positionals.map((company) => save(list, company, options.values.out)));
  for (const { company, message } of results) console.log(`${company}: ${message}`);
  process.exitCode = results.every(({ saved }) => saved) ? 0 : 1;
} catch (error) {
  console.error(`Could not get the logos: ${messageOf(error)}`);
  process.exitCode = 2;
}
