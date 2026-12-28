import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";

const USAGE = "usage: node logo.mjs <company> [<company> ...] [--out <folder>]";
const LIST = "https://api.svgl.app";
const SECOND = "https://cdn.jsdelivr.net/gh/gilbarbara/logos@main/logos";
const TIMEOUT = 20_000;
const SHORT_NAMES = {
  aws: "amazon web services",
  gcp: "google cloud",
  azure: "microsoft azure",
  x: "x (formerly twitter)",
  claude: "claude ai",
};

const plain = (name) => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const fileName = (name) => plain(name).replaceAll(" ", "-");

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

// Returns { light, dark } addresses. Both are the same when one file works in both modes.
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
  // The second library keeps the symbol alone under "-icon", which fits a square better than the full name.
  for (const name of [`${fileName(company)}-icon`, fileName(company)]) {
    const light = await downloadSvg(`${SECOND}/${name}.svg`);
    if (light) return { source: "gilbarbara/logos", light, dark: null };
  }
  return null;
}

const WIDE = 1.6;

function notesFor({ light, dark }) {
  const [, , width, height] = /viewBox="([^"]+)"/i.exec(light)?.[1].trim().split(/[\s,]+/).map(Number) ?? [];
  const notes = [];
  if (width / height > WIDE) notes.push("a wide logo with the full name, small in a square");
  if (!dark) notes.push("one file for both modes, look at it on a dark background");
  return notes.length ? ` (${notes.join("; ")})` : "";
}

async function save(list, company, folder) {
  const logo = await getLogo(list, company);
  if (!logo) return { company, message: "not found, take it from the company's brand page" };
  const name = fileName(company);
  const files = logo.dark ? { [`${name}-light.svg`]: logo.light, [`${name}-dark.svg`]: logo.dark } : { [`${name}.svg`]: logo.light };
  await Promise.all(Object.entries(files).map(([file, svg]) => writeFile(join(folder, file), svg)));
  return { company, saved: true, message: `${Object.keys(files).join(", ")} from ${logo.source}${notesFor(logo)}` };
}

let options;
try {
  options = parseArgs({ allowPositionals: true, options: { out: { type: "string", default: "logos" } } });
  if (options.positionals.some((name) => !plain(name))) throw new Error("A company name is empty");
} catch (error) {
  console.error(`${error.message}\n${USAGE}`);
  process.exit(2);
}
if (options.positionals.length === 0) {
  console.error(USAGE);
  process.exit(2);
}

try {
  const list = await (await download(LIST)).json();
  await mkdir(options.values.out, { recursive: true });
  const results = await Promise.all(options.positionals.map((company) => save(list, company, options.values.out)));
  for (const { company, message } of results) console.log(`${company}: ${message}`);
  process.exitCode = results.every(({ saved }) => saved) ? 0 : 1;
} catch (error) {
  console.error(`Could not get the logos: ${error.message}`);
  process.exitCode = 2;
}
