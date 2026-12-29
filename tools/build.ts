// Turns src into the files people copy: skills/unshout/assets and skills/unshout/scripts.
// With --check it writes nothing, and fails when those files are not up to date.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { type BuildOptions, build } from "esbuild";

const ROOT = join(import.meta.dirname, "..");
const SRC = join(ROOT, "src");
const SKILL = join(ROOT, "skills/unshout");

const PAGE: BuildOptions = { format: "iife", platform: "browser" };
const NODE: BuildOptions = { format: "esm", platform: "node", external: ["playwright-core"] };
const SCRIPTS: [source: string, output: string, options: BuildOptions][] = [
  ["starter/index.ts", "assets/starter.js", PAGE],
  ["data/index.ts", "assets/data.js", PAGE],
  ["checker/page/index.ts", "scripts/inspect-page.js", { ...PAGE, globalName: "unshout" }],
  ["checker/cli.ts", "scripts/check.mjs", NODE],
  ["logo.ts", "scripts/logo.mjs", NODE],
];

async function buildScript(source: string, options: BuildOptions) {
  const { outputFiles } = await build({
    ...options,
    entryPoints: [join(SRC, source)],
    absWorkingDir: ROOT,
    bundle: true,
    charset: "utf8",
    legalComments: "inline",
    target: "es2023",
    write: false,
  });
  return outputFiles[0].text;
}

// Joins the files as they are, so the result stays readable
async function buildStyles(source: string) {
  const path = join(SRC, source);
  const names = [...(await readFile(path, "utf8")).matchAll(/@import "(.+?)";/g)].map(([, name]) => name);
  const parts = await Promise.all(names.map((name) => readFile(join(dirname(path), name), "utf8")));
  return parts.join("\n");
}

// data.js is a plain script, so its types are global
async function buildTypes() {
  const types = (await readFile(join(SRC, "data/types.ts"), "utf8")).replaceAll("export ", "");
  return `${types}
declare function createChart(root: HTMLElement, options: ChartOptions): { show(points: ChartPoint[], texts: ChartTexts): void };
declare function createTable(root: HTMLElement, options: TableOptions): { render(): void };
declare function make<K extends keyof HTMLElementTagNameMap>(name: K, props?: Record<string, unknown>, ...children: (Node | string)[]): HTMLElementTagNameMap[K];
declare function mover(length: number): (step: (time: number) => void) => void;
`;
}

const files = new Map<string, string>([
  ["assets/starter.css", await buildStyles("starter/index.css")],
  ["assets/data.css", await buildStyles("data/index.css")],
  ["assets/data.d.ts", await buildTypes()],
]);
for (const [source, output, options] of SCRIPTS) files.set(output, await buildScript(source, options));

if (process.argv.includes("--check")) {
  const current = await Promise.all(
    [...files].map(async ([name, text]) => ({ name, isSame: (await readFile(join(SKILL, name), "utf8").catch(() => "")) === text })),
  );
  const old = current.filter(({ isSame }) => !isSame).map(({ name }) => name);
  if (old.length) console.error(`Not up to date, run npm run build: ${old.join(", ")}`);
  process.exitCode = old.length ? 1 : 0;
} else {
  for (const [name, text] of files) {
    await mkdir(dirname(join(SKILL, name)), { recursive: true });
    await writeFile(join(SKILL, name), text);
  }
  console.log(`Built ${files.size} files`);
}
