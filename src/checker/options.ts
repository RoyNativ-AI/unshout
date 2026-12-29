import { statSync } from "node:fs";
import { basename, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { fail, messageOf } from "../shared/errors.ts";

const USAGE =
  'usage: node check.mjs <url or file.html> [more pages of the same product] [--widths 320,375,768,1440] [--click "<selector>"] [--type "<selector> => <text>"] [--filter "<selector>"] [--shots <folder>] [--json]';

export type Target = { name: string; url: string };
export type Options = ReturnType<typeof readOptions>;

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
        json: { type: "boolean", default: false },
      },
    });
  } catch (error) {
    return fail(`${messageOf(error)}\n${USAGE}`);
  }
}

function readTarget(input: string): Target {
  if (statSync(input, { throwIfNoEntry: false })?.isFile()) return { name: basename(input), url: pathToFileURL(resolve(input)).href };
  if (!URL.canParse(input) || !/^https?:/i.test(input)) fail(`"${input}" is not a file or an http(s) URL`);
  const { pathname, search } = new URL(input);
  return { name: pathname + search, url: input };
}

export function readOptions() {
  const parsed = parse();
  if (!parsed.positionals.length) fail(USAGE);
  const targets = parsed.positionals.map(readTarget);
  const widths = parsed.values.widths.split(",").map(Number);
  if (widths.some((width) => !Number.isInteger(width) || width < 200)) {
    fail("--widths needs whole numbers of at least 200, like 375,1440");
  }
  // Clicks and typing run in the order they were written.
  const steps = parsed.tokens
    .filter((token) => token.kind === "option")
    .filter(({ name }) => name === "click" || name === "type")
    .map(({ name, value = "" }): { selector: string; text?: string } => {
      if (name === "click") return { selector: value };
      const [selector, text, ...rest] = value.split(" => ");
      if (text === undefined || rest.length) fail('--type needs "<selector> => <text>"');
      return { selector, text };
    });
  if ((steps.length || parsed.values.filter.length) && targets.length > 1)
    fail("--click, --type and --filter work with one page at a time");
  return { ...parsed.values, steps, widths, targets };
}
