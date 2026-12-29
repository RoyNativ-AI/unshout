import { statSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { fail, messageOf } from "../shared/errors.ts";

const USAGE =
  'usage: node check.mjs <url or file.html> [more pages of the same product] [--widths 320,375,768,1200,1440] [--click "<selector>"] [--type "<selector> => <text>"] [--filter "<selector>"] [--before <old url or file.html>] [--fix] [--shots <folder>] [--json]';

export type Target = { name: string; url: string; file: string }; // file is the start of the names of its screenshots
export type Step = { selector: string; text?: string };
export type Options = ReturnType<typeof readOptions>;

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
        json: { type: "boolean", default: false },
      },
    });
  } catch (error) {
    return fail(`${messageOf(error)}\n${USAGE}`);
  }
}

export const isFile = (path: string) => statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;

function readTarget(input: string): { name: string; url: string } {
  const at = isFile(input) ? -1 : input.indexOf("#");
  const [path, place] = at < 0 ? [input, ""] : [input.slice(0, at), input.slice(at)];
  if (isFile(path)) return { name: basename(path) + place, url: pathToFileURL(resolve(path)).href + place };
  if (!URL.canParse(input) || !/^https?:/i.test(input)) fail(`"${input}" is not a file or an http(s) URL`);
  const { pathname, search, hash } = new URL(input);
  return { name: pathname + search + hash, url: input };
}

// Two pages never share a name in the report, or the file of a screenshot
export function readTargets(inputs: string[]): Target[] {
  const names = new Set<string>();
  const files = new Set<string>();
  const unique = (used: Set<string>, text: string, numbered: (count: number) => string) => {
    let result = text;
    for (let count = 2; used.has(result.toLowerCase()); count++) result = numbered(count);
    used.add(result.toLowerCase()); // capital letters do not make a new file on a Mac
    return result;
  };
  return inputs.map(readTarget).map(({ name, url }) => {
    const file =
      name
        .replace(/[^\p{L}\p{N}_-]+/gu, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80) || "home";
    return { url, name: unique(names, name, (count) => `${name} (${count})`), file: unique(files, file, (count) => `${file}-${count}`) };
  });
}

type Token = { kind: string; name?: string; value?: string };

// Clicks and typing run in the order they were written.
export const readSteps = (tokens: Token[]): Step[] =>
  tokens
    .filter(({ kind, name }) => kind === "option" && (name === "click" || name === "type"))
    .map(({ name, value = "" }) => {
      if (name === "click") return { selector: value };
      const [selector, text, ...rest] = value.split(" => ");
      if (text === undefined || rest.length) fail('--type needs "<selector> => <text>"');
      return { selector, text };
    });

export function readOptions() {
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
  if (before !== undefined && (targets.length > 1 || steps.length || parsed.values.filter.length))
    fail("--before compares one new page with one old page, without other pages, --click, --type or --filter");
  const old: Target | null = before === undefined ? null : { ...readTarget(before), file: "before" };
  const folders = [...parsed.positionals, before ?? ""].filter(isFile).map((path) => dirname(resolve(path)));
  return { ...parsed.values, steps, widths, targets, old, folders };
}
