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
  ["billing/index.ts", "assets/billing.js", PAGE],
  ["chat/index.ts", "assets/chat.js", PAGE],
  ["checker/page/index.ts", "scripts/inspect-page.js", { ...PAGE, globalName: "unshout" }],
  ["checker/cli.ts", "scripts/check.mjs", NODE],
  ["compare/cli.ts", "scripts/compare.mjs", NODE],
  ["logo.ts", "scripts/logo.mjs", NODE],
  ["remember.ts", "scripts/remember.mjs", NODE],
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

// The names here are common words, so they stay inside one namespace
async function buildBillingTypes() {
  const [types, options] = await Promise.all(["types.ts", "options.ts"].map((name) => readFile(join(SRC, "billing", name), "utf8")));
  const parts = [types, options.replace(/^import .*\n+/, "")];
  return `declare namespace Billing {
${parts.join("\n").replaceAll("export ", "")}
}
declare function connectBilling(address: string): Billing.BillingSource & Billing.ShopSource;
declare function createPlans(root: HTMLElement, options: Billing.PlansOptions): void;
declare function createBilling(dialog: HTMLDialogElement, options: Billing.BillingScreensOptions): { refresh(): Promise<void> };
declare function createCart(dialog: HTMLDialogElement, options: Billing.CartOptions): void;
declare function loadStripe(publishableKey: string): Promise<import("@stripe/stripe-js").Stripe>;
declare function stripeLook(host: HTMLElement): Pick<import("@stripe/stripe-js").StripeElementsOptionsMode, "appearance" | "fonts">;
declare function mountFields(host: HTMLElement, fields: import("@stripe/stripe-js").StripeElementBase, title?: string): Promise<void>;
declare function mountPayment(
  host: HTMLElement,
  options: {
    cards: Pick<Billing.Card, "id" | "brand" | "last4">[];
    logos: Record<string, string>;
    title?: string;
    create: () => import("@stripe/stripe-js").StripeElementBase;
  },
): Promise<() => string | null>;
declare function haptic(kind: "tick" | "press" | "success" | "error"): void;
declare function formatMoney(amount: number, currency: string, language?: string): string;
`;
}

async function buildStarterTypes() {
  const [row, live] = await Promise.all(["select-row.ts", "live-fields.ts"].map((name) => readFile(join(SRC, "starter", name), "utf8")));
  const only = (text: string, name: string) =>
    text.match(new RegExp(`export type ${name} = [^]*?\\n?};?(?=.*\\n)`))?.[0].replace("export ", "") ?? "";
  return `declare namespace Live {
${[only(row, "Choice"), "type LiveChoices = Record<string, string>;", only(live, "LiveField")].join("\n")}
}
declare function createLiveFields(
  host: HTMLElement,
  options: { fields: Live.LiveField[]; saved?: Live.LiveChoices; onChange?: (chosen: Live.LiveChoices, isComplete: boolean) => void },
): Promise<void>;
`;
}

async function buildChatTypes() {
  const types = (await readFile(join(SRC, "chat/types.ts"), "utf8")).replace(/^import .*\n+/, "").replaceAll("export ", "");
  const words = (await readFile(join(SRC, "chat/words.ts"), "utf8")).match(/^ {2}\w+(?=: ".*",$)/gm) ?? [];
  const names = [...new Set(words.map((word) => `"${word.trim()}"`))].join(" | ");
  return `declare namespace Chat {
type ChatWords = Record<${names}, string>;
${types}}
declare function createChat(root: HTMLElement, options: Chat.ChatOptions): { ask(text: string): void; clear(): void };
declare function readChatEvents(response: Response): AsyncGenerator<Chat.ChatEvent>;
`;
}

const files = new Map<string, string>([
  ["assets/starter.css", await buildStyles("starter/index.css")],
  ["assets/starter.d.ts", await buildStarterTypes()],
  ["assets/data.css", await buildStyles("data/index.css")],
  ["assets/data.d.ts", await buildTypes()],
  ["assets/chat.css", await readFile(join(SRC, "chat/index.css"), "utf8")],
  ["assets/chat.d.ts", await buildChatTypes()],
  ["assets/billing.css", await buildStyles("billing/index.css")],
  ["assets/billing.d.ts", await buildBillingTypes()],
  ["assets/server/stripe.ts", (await readFile(join(SRC, "server/stripe.ts"), "utf8")).replace("../billing/types.ts", "./types.ts")],
  ["assets/server/types.ts", await readFile(join(SRC, "billing/types.ts"), "utf8")],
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
