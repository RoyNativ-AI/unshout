import { statSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { fail, messageOf } from "../shared/errors.ts";

const USAGE =
  'usage: node check.mjs <url or file.html> [--widths 320,375,768,1440] [--click "<selector>"] [--type "<selector> => <text>"] [--shots <folder>] [--json]';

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
        shots: { type: "string" },
        json: { type: "boolean", default: false },
      },
    });
  } catch (error) {
    return fail(`${messageOf(error)}\n${USAGE}`);
  }
}

export function readOptions() {
  const parsed = parse();
  const [input] = parsed.positionals;
  if (!input) fail(USAGE);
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
  const isFile = statSync(input, { throwIfNoEntry: false })?.isFile();
  if (!isFile && !/^https?:\/\//i.test(input)) fail(`"${input}" is not a file or an http(s) URL`);
  return { ...parsed.values, steps, widths, target: isFile ? pathToFileURL(resolve(input)).href : input };
}
