import type { Agent, Report, State, Step } from "../types";

export const EMPTY: Report = { isOn: false, steps: [], pages: [], agents: [] };

const STATES: Record<string, State> = { pending: "waiting", in_progress: "now", completed: "done" };
const toState = (status: unknown): State => STATES[String(status)] ?? "waiting";

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields => typeof value === "object" && value !== null;
const listOf = (value: unknown): Fields[] => (Array.isArray(value) ? value.filter(isFields) : []);

// Every app has its own task list tool. All of them end as the same steps.
export function readSteps(steps: Step[], tool: string, input: Fields, result: unknown): Step[] {
  if (tool === "TodoWrite") return toSteps(listOf(input.todos));
  if (tool === "TaskCreate") {
    const task = isFields(result) && isFields(result.task) ? result.task : null;
    return task ? [...steps, { id: String(task.id), name: String(input.subject), state: "waiting" }] : steps;
  }
  if (tool === "TaskUpdate") {
    if (input.status === "deleted") return steps.filter(({ id }) => id !== input.taskId);
    return steps.map((step) =>
      step.id === input.taskId
        ? { ...step, name: String(input.subject ?? step.name), state: input.status ? toState(input.status) : step.state }
        : step,
    );
  }
  if (tool.endsWith("__update_plan")) return readPlan(steps, input);
  return steps;
}

const toSteps = (items: Fields[]) =>
  items.map(({ content, status }, index) => ({ id: String(index + 1), name: String(content), state: toState(status) }));

function readPlan(steps: Step[], { items, advance, done, start }: Fields): Step[] {
  if (Array.isArray(items)) return toSteps(listOf(items));
  if (advance) {
    const now = steps.findIndex(({ state }) => state === "now");
    const next = steps.findIndex(({ state }) => state === "waiting");
    return steps.map((step, index) => (index === now ? { ...step, state: "done" } : index === next ? { ...step, state: "now" } : step));
  }
  const finished = Array.isArray(done) ? done : [];
  return steps.map((step, index) =>
    finished.includes(index + 1) ? { ...step, state: "done" } : start === index + 1 ? { ...step, state: "now" } : step,
  );
}

const CHECK = /check\.mjs["']?((?:\s+(?:"[^"]*"|'[^']*'|[^\s;|&<>)]+))*)/g;
const WITH_VALUE = ["--widths", "--shots", "--click", "--type", "--filter", "--before"];

// The pages one command opened. A page with an open menu is counted apart from the page itself.
function namesIn(args: string) {
  const words = [...args.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(([, double, single, plain]) => double ?? single ?? plain ?? "");
  const isOpened = words.some((word) => ["--click", "--type", "--filter"].includes(word));
  const pages = words.filter((word, index) => !word.startsWith("--") && !WITH_VALUE.includes(words[index - 1] ?? ""));
  const names = pages.map(nameOf);
  return names.length ? names.join(", ") + (isOpened ? ", opened" : "") : null;
}

function nameOf(address: string) {
  if (address.includes("$")) return "Several pages"; // a loop in the shell hides the names
  const path = address.replace(/^https?:\/\/[^/]+/, "").replace(/[?#].*$/, "");
  const last = path.split("/").filter(Boolean).at(-1) ?? "home";
  const words = last.replace(/\.html?$/, "").replaceAll(/[-_]+/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// What the checker of this skill printed: "3 errors, 2 warnings" for every run in the command
export function readCheck(report: Report, command: string, output: string): Report {
  const runs = [...command.matchAll(CHECK)].map(([, args]) => namesIn(args ?? "")).filter((name) => name !== null);
  const counts = [...output.matchAll(/(\d+) errors, (\d+) warnings/g)].map(([, errors, warnings]) => Number(errors) + Number(warnings));
  if (!runs.length || !counts.length) return report;
  const isPaired = runs.length === counts.length;
  const results = isPaired
    ? runs.map((name, index) => ({ name, left: counts[index] ?? 0 }))
    : [{ name: "Several pages", left: sum(counts) }];
  const pages = [...report.pages];
  for (const { name, left } of results) {
    const at = pages.findIndex((page) => page.name === name);
    const before = pages[at];
    if (before) pages[at] = { name, found: Math.max(before.found, left), left };
    else pages.push({ name, found: left, left });
  }
  return { ...report, isOn: true, pages };
}

export const setAgent = (agents: Agent[], agent: Agent) => [...agents.filter(({ id }) => id !== agent.id), agent];

export const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0);

export function summarize({ steps, pages }: Report) {
  const done = steps.filter(({ state }) => state === "done").length;
  const found = sum(pages.map((page) => page.found));
  const left = sum(pages.map((page) => page.left));
  return { done, all: steps.length, now: steps.find(({ state }) => state === "now")?.name, found, left, fixed: found - left };
}
