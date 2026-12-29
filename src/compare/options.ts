import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { isFile, readSteps, readTargets } from "../checker/options.ts";
import { fail, messageOf } from "../shared/errors.ts";

const USAGE = `usage: node compare.mjs before <url, file.html or picture.png> [more pages] --out <folder> [--only "<selector>"] [--width 320]
       node compare.mjs after [the new pages, when they moved] --out <folder> [--labels "Before,After"] [--name <picture>]
Both take --click "<selector>" and --type "<selector> => <text>" with one page, and --dark. --only shows one part of the page from close, and --width one width instead of a computer and a phone. --again replaces the pictures of "before".
--name redoes one picture, such as orders-menu, with a new --only or --click when that part has another name now.`;

export type Side = "before" | "after";
export type Options = ReturnType<typeof readOptions>;

function parse() {
  try {
    return parseArgs({
      tokens: true,
      allowPositionals: true,
      options: {
        out: { type: "string" },
        labels: { type: "string", default: "Before,After" },
        click: { type: "string", multiple: true, default: [] },
        type: { type: "string", multiple: true, default: [] },
        only: { type: "string" },
        name: { type: "string" },
        width: { type: "string" },
        dark: { type: "boolean", default: false },
        again: { type: "boolean", default: false },
      },
    });
  } catch (error) {
    return fail(`${messageOf(error)}\n${USAGE}`);
  }
}

const isSide = (word: string | undefined): word is Side => word === "before" || word === "after";

export function readOptions() {
  const { values, positionals, tokens } = parse();
  const [side, ...inputs] = positionals;
  const { out, dark, again, only } = values;
  if (!isSide(side) || !out || (side === "before" && !inputs.length)) return fail(USAGE);
  const labels = values.labels.split(",").map((label) => label.trim());
  if (labels.length !== 2 || labels.some((label) => !label)) fail('--labels needs two words, like "Before,After"');
  const width = values.width === undefined ? undefined : Number(values.width);
  if (width !== undefined && (!Number.isInteger(width) || width < 200)) fail("--width needs a whole number of at least 200, like 320");
  const steps = readSteps(tokens);
  if (steps.length && inputs.length > 1) fail("--click and --type work with one page at a time");
  const folders = inputs.filter(isFile).map((path) => resolve(path, ".."));
  return { side, out: resolve(out), dark, again, labels, steps, only, width, picture: values.name, folders, targets: readTargets(inputs) };
}
