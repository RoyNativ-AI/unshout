import { atom, type Register, read, update } from "claude-code";
import type { Report, State } from "../types";
import { EMPTY, readCheck, readSteps, setAgent, summarize } from "./report";

const PANE = "progress";
const TITLE = "Unshout";
const COMMAND = "unshout-progress";
const report = atom({ plugin: "unshout", key: "report" } as const, EMPTY, { shape: "report-1" });

const MARKS: Record<State, string> = { waiting: "·", now: "›", done: "✓", stopped: "×" };
const AGENT_WORDS: Record<State, string> = { waiting: "Waiting", now: "Working", done: "Done", stopped: "Stopped" };
const ENDINGS: Record<string, State> = { completed: "done", failed: "stopped", stopped: "stopped" };

// A live report beside the chat while Unshout works: the steps, what the checker found and what is left, and the agents.
// It only listens, and only to the task list, the checker and the agents. Nothing is sent anywhere, and no tool call is changed.
export const register: Register = (on) => {
  on("session.start", async ($, e, next) => {
    await $.command.register({ name: COMMAND, description: "Show what Unshout is doing now" });
    return next(e);
  });

  on("command.run", { command: COMMAND }, async ($) => {
    const { isPlaced } = await $.ui.open({ id: PANE, title: TITLE });
    const { done, all, found, left } = summarize(await read($, report));
    if (isPlaced) return { text: "The progress of Unshout is open." };
    return {
      text: all || found ? `${done} of ${all} steps done, ${found - left} of ${found} problems fixed` : "Unshout is not working now.",
    };
  });

  // The skill was loaded, by the person or by the agent. A finished report makes room for a new one.
  on("skill.prompt", async ($, e, next) => {
    if (e.skill === "unshout" || e.skill === "unshout:unshout") {
      await update($, report, (now) => (now.isOn && now.steps.some(({ state }) => state !== "done") ? now : { ...EMPTY, isOn: true }));
      await $.ui.open({ id: PANE, title: TITLE });
    }
    return next(e);
  });

  // Only the runs of our own checker are heard, and no other command
  on("tool.call", { tool: "Bash", command: /check\.mjs/ }, async ($, e, next) => {
    const ran = await next(e);
    const { isOn } = await read($, report);
    await update($, report, (now) => readCheck(now, e.command, textOf(ran)));
    if (!isOn && (await read($, report)).isOn) await $.ui.open({ id: PANE, title: TITLE });
    return ran;
  });

  // The task lists of the different apps
  on("tool.call", { tool: ["TodoWrite", "TaskCreate", "TaskUpdate", /__update_plan$/] }, async ($, e, next) => {
    const ran = await next(e);
    // An agent keeps a list of its own, and it is not the list of this work
    if (!e.agentId && (await read($, report)).isOn)
      await update($, report, (now) => ({ ...now, steps: readSteps(now.steps, e.tool, { ...e }, ran.result) }));
    return ran;
  });

  on("agent.spawn", async ($, e, next) => {
    const started = await next(e);
    const id = started.agentId;
    if (id && (await read($, report)).isOn)
      await update($, report, (now) => ({ ...now, agents: setAgent(now.agents, { id, name: e.description, state: "now" }) }));
    return started;
  });

  on("agent.report", async ($, e, next) => {
    await update($, report, (now) => ({
      ...now,
      agents: now.agents.map((agent) => (agent.id === e.agentId ? { ...agent, state: ENDINGS[e.status] ?? "done" } : agent)),
    }));
    return next(e);
  });

  on("ui.render", { component: "Pane", requestId: PANE }, async ($, e) => {
    const { Box, Text, Progress } = $.ui.resolve(e);
    const all = await read($, report);
    const { steps, pages, agents } = all;
    const total = summarize(all);
    const isDone = total.all > 0 && total.done === total.all;
    if (!steps.length && !pages.length && !agents.length)
      return <Text dimColor>{all.isOn ? "Looking at the screen. The first results show up here." : "Unshout is not working now."}</Text>;
    return (
      <Box flexDirection="column" gap={1}>
        {total.all > 0 && (
          <Progress
            label={isDone ? "Finished" : (total.now ?? "Working")}
            value={total.done}
            max={total.all}
            valueText={`${total.done} of ${total.all}`}
          />
        )}
        {total.found > 0 && (
          <Text bold>{total.left ? `${total.fixed} of ${total.found} problems fixed` : `All ${total.found} problems fixed`}</Text>
        )}
        {pages.length > 0 && (
          <Box flexDirection="column">
            {pages.map(({ name, found, left }) => (
              <Box justifyContent="space-between" gap={2}>
                <Text>{name}</Text>
                <Text dimColor>{found === left ? (left ? `${left} found` : "Clean") : `${found} → ${left}`}</Text>
              </Box>
            ))}
          </Box>
        )}
        {steps.length > 0 && (
          <Box flexDirection="column">
            {steps.map(({ name, state }) => (
              <Text bold={state === "now"} dimColor={state === "done" || state === "waiting"}>
                {MARKS[state]} {name}
              </Text>
            ))}
          </Box>
        )}
        {agents.length > 0 && (
          <Box flexDirection="column">
            <Text bold>Agents</Text>
            {agents.map(({ name, state }) => (
              <Box justifyContent="space-between" gap={2}>
                <Text>{name}</Text>
                <Text dimColor={state !== "now"}>{AGENT_WORDS[state]}</Text>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    );
  });
};

// The checker exits with 1 when it finds errors, so its words may be in the error and not in the output
function textOf(ran: { result?: unknown; text?: unknown; deny?: string }) {
  const { result, text } = ran;
  if (typeof result === "object" && result !== null && "stdout" in result) return String(result.stdout);
  return [result, text].filter((part) => typeof part === "string").join("\n");
}
