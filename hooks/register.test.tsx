import { expect, type TestBody, test } from "claude-code/testing";

const PANE = {
  plugin: "unshout",
  component: "Pane",
  requestId: "progress",
  props: { title: "Unshout", isFocused: false, bodyColumns: 40, placement: "dock", scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const;
const SURFACES = ["terminal", "desktop", "vscode", "mobile"] as const;

type Test = Parameters<TestBody>;

// What the engine answers beneath the plugin. Bash prints what the checker would.
function engine(on: Test[1], output: { now: string }) {
  const opened: string[] = [];
  on("command.register", () => ({ value: { command: "unshout-progress" } }));
  on("ui.open", (_, e) => {
    opened.push(e.id);
    return { value: { isPlaced: true } };
  });
  on("skill.prompt", (_, e) => ({ text: e.text }));
  on("agent.spawn", () => ({ model: "sonnet", agentId: "a1" }));
  on("agent.report", (_, e) => ({ text: e.text }));
  let tasks = 0;
  on("tool.call", (_, e) => {
    if (e.tool === "TaskCreate") return { result: { task: { id: String(++tasks), subject: "" } } };
    if (e.tool === "Bash") return { result: { stdout: output.now, stderr: "", interrupted: false } };
    return { result: {} };
  });
  return opened;
}

const load = ($: Test[0], skill = "unshout:unshout") =>
  $.skill.prompt({ skill, text: "", frontmatter: {}, source: "plugin" } as Parameters<typeof $.skill.prompt>[0]);

async function wordsOf($: Test[0], surface: (typeof SURFACES)[number] = "desktop") {
  const ui = await $.ui.mount({ ...PANE, surface });
  const words = (await ui.findAll({ type: "Text" })).map(({ text }) => text);
  const tree = JSON.stringify(await ui.findAll({}));
  await ui.unmount();
  return { words, tree };
}

test("loading the skill opens the report, and another skill does not", async ($, on) => {
  const opened = engine(on, { now: "" });
  await load($, "other");
  expect(opened.length).toBe(0);
  await load($);
  expect(opened).toEqual(["progress"]);
  expect((await wordsOf($)).words[0]).toMatch(/Looking at the screen/);
});

test("the task list becomes steps, on every surface", async ($, on) => {
  engine(on, { now: "" });
  await load($);
  await $.tool.call({ tool: "TaskCreate", subject: "Look at Orders", description: "" });
  await $.tool.call({ tool: "TaskCreate", subject: "Fix the spacing", description: "" });
  await $.tool.call({ tool: "TaskUpdate", taskId: "1", status: "completed" });
  await $.tool.call({ tool: "TaskUpdate", taskId: "2", status: "in_progress" });
  for (const surface of SURFACES) {
    const { words, tree } = await wordsOf($, surface);
    expect(words).toContain("✓ Look at Orders");
    expect(words).toContain("› Fix the spacing");
    expect(`${surface} ${tree}`).toContain("1 of 2");
  }
});

test("the lists of other apps work too", async ($, on) => {
  engine(on, { now: "" });
  await load($);
  await $.tool.call({
    tool: "TodoWrite",
    todos: [
      { content: "Look", status: "completed", activeForm: "Looking" },
      { content: "Check", status: "in_progress", activeForm: "Checking" },
    ],
  });
  expect((await wordsOf($)).words).toContain("› Check");
  const plan = "mcp__app__update_plan" as "TodoWrite";
  await $.tool.call({
    tool: plan,
    items: [
      { content: "One", status: "in_progress" },
      { content: "Two", status: "pending" },
    ],
  } as never);
  await $.tool.call({ tool: plan, advance: true } as never);
  const { words } = await wordsOf($);
  expect(words).toContain("✓ One");
  expect(words).toContain("› Two");
});

test("the checker says what was found and what is left", async ($, on) => {
  const output = { now: "error A5 ...\n6 errors, 22 warnings" };
  engine(on, output);
  await load($);
  const command = 'node "/skills/unshout/scripts/check.mjs" http://localhost:3000/orders --shots "/tmp/a b"';
  await $.tool.call({ tool: "Bash", command });
  expect((await wordsOf($)).words).toContain("28 found");
  output.now = "0 errors, 3 warnings";
  await $.tool.call({ tool: "Bash", command });
  const { words } = await wordsOf($);
  expect(words).toContain("Orders");
  expect(words).toContain("28 → 3");
  expect(words).toContain("25 of 28 problems fixed");
});

test("a check starts the report when the skill was not seen, and other commands do nothing", async ($, on) => {
  const opened = engine(on, { now: "1 errors, 0 warnings" });
  await $.tool.call({ tool: "Bash", command: "npm test" });
  expect(opened.length).toBe(0);
  await $.tool.call({ tool: "Bash", command: "node scripts/check.mjs page.html" });
  expect(opened).toEqual(["progress"]);
});

test("agents are listed until they report", async ($, on) => {
  engine(on, { now: "" });
  await load($);
  await $.agent.spawn({ tool_use_id: "t", prompt: "", description: "Fix the Reports page", subagentType: "claude" } as never);
  expect((await wordsOf($)).words).toContain("Working");
  await $.agent.report({ agentId: "a1", subagentType: "claude", status: "completed", text: "" } as never);
  const { words } = await wordsOf($);
  expect(words).toContain("Fix the Reports page");
  expect(words).toContain("Done");
});
