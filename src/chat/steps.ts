import { make } from "../data/make.ts";
import { icon } from "../shared/icons.ts";
import { chatIcon } from "./icons.ts";
import type { ChatStep } from "./types.ts";
import { countSeconds, countSources, fill, words } from "./words.ts";

const READABLE = 500; // milliseconds that each step stays, so its words can be read

// One line that says what happens now. When the answer starts it folds into a short summary, and opens to all the steps.
export function createSteps(say: (text: string) => void) {
  const now = make("span", { dir: "auto" }, words.thinking);
  const spinner = make("span", { className: "spinner", "aria-hidden": "true" });
  const id = `steps-${crypto.randomUUID()}`;
  const line = make(
    "button",
    { className: "chat-now", type: "button", "aria-expanded": "false", "aria-controls": id, disabled: true },
    spinner,
    now,
    icon("down", 16),
  );
  const list = make("ol", { id, className: "chat-steps", hidden: true });
  const element = make("div", { className: "chat-work" }, line, list);
  const steps = new Map<string, ChatStep>();
  const began = performance.now();
  let changed = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isDone = false;

  line.addEventListener("click", () => {
    list.hidden = !list.hidden;
    line.setAttribute("aria-expanded", String(!list.hidden));
  });

  return {
    element,
    add(step: ChatStep) {
      if (isDone) return;
      steps.set(step.id, step);
      list.replaceChildren(
        ...[...steps.values()].map(({ kind, text, detail }) =>
          make(
            "li",
            {},
            chatIcon(kind, 18),
            make("span", {}, text),
            ...(detail ? [make("span", { className: "quiet", dir: "auto" }, detail)] : []),
          ),
        ),
      );
      line.disabled = false;
      clearTimeout(timer);
      timer = setTimeout(
        () => {
          if (now.textContent === step.text) return;
          now.textContent = step.text;
          changed = performance.now();
          say(step.text);
        },
        Math.max(0, changed + READABLE - performance.now()),
      );
    },
    finish(sources: number) {
      if (isDone) return;
      isDone = true;
      clearTimeout(timer);
      spinner.remove();
      if (!steps.size) return element.remove(); // it answered right away, so there is nothing to tell
      const time = countSeconds(performance.now() - began);
      now.textContent = fill(sources ? words.read : words.thought, { time, sources: countSources(sources) });
    },
  };
}
