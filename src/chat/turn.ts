import { make } from "../data/make.ts";
import { haptic } from "../shared/haptic.ts";
import { icon } from "../shared/icons.ts";
import type { Draft } from "./composer.ts";
import { fileChip } from "./file-chip.ts";
import { type ChatIcon, chatIcon } from "./icons.ts";
import { createText, plainText } from "./markdown.ts";
import { createSteps } from "./steps.ts";
import type { ChatEvent, ChatSource } from "./types.ts";
import { countSources, formatFull, formatTime, isRightToLeft, words } from "./words.ts";

export type TurnActions = {
  say(text: string): void; // for screen readers
  onReply(message: HTMLElement, text: string): void;
  onEdit(): void;
  onRetry(): void;
  onAsk(question: string): void;
  onFind(): void; // goes to the message this one replies to
  onRate?(rate: "good" | "bad" | null, answer: string): void;
};
export type Ending = { kind: "done" | "stopped" } | { kind: "failed"; reason: string };

const small = (kind: ChatIcon, name: string, onPress: (button: HTMLButtonElement) => void) => {
  const button = make("button", { className: "chat-small", type: "button", "aria-label": name, "data-tip": name }, chatIcon(kind, 18));
  button.addEventListener("click", () => onPress(button));
  return button;
};

const copy = (read: () => string) =>
  small("copy", words.copy, async (button) => {
    await navigator.clipboard.writeText(read());
    haptic("tick");
    button.replaceChildren(icon("check", 18));
    setTimeout(() => button.replaceChildren(chatIcon("copy", 18)), 1500);
  });

const timeOf = (at: Date) =>
  make("time", { className: "chat-time", dateTime: at.toISOString(), "data-tip": formatFull(at) }, formatTime(at));

// One question with its answer
export function createTurn(draft: Draft, actions: TurnActions, askedAt = new Date()) {
  const bubble = make("div", { className: "chat-bubble", dir: "auto" }, draft.text);
  const mine = make("article", { className: "chat-mine" }, make("h2", { className: "chat-who" }, words.question));
  if (draft.about) {
    const about = make(
      "button",
      { className: "chat-quote", type: "button" },
      chatIcon("reply", 16),
      make("span", { dir: "auto" }, draft.about),
    );
    about.addEventListener("click", actions.onFind);
    mine.append(about);
  }
  if (draft.files.length) mine.append(...draft.files.map((file) => fileChip(file)));
  const mineActions = make(
    "div",
    { className: "chat-actions" },
    small("reply", words.reply, () => actions.onReply(mine, draft.text)),
    copy(() => draft.text),
    small("edit", words.edit, actions.onEdit),
  );
  if (draft.text) mine.append(make("div", { className: "chat-line" }, mineActions, bubble));
  mine.append(timeOf(askedAt));

  const theirs = make("article", { className: "chat-theirs" });
  const element = make("section", { className: "chat-turn" }, mine, theirs);
  if (isRightToLeft(draft.text)) element.dir = "rtl"; // a Hebrew answer starts on the right, so the question stands on the left
  let text = "";
  let sources: ChatSource[] = [];
  let questions: string[] = [];
  let steps = createSteps(actions.say);
  let drawText = createText(make("div"));
  let frame = 0;
  let body = make("div");

  const start = () => {
    cancelAnimationFrame(frame);
    text = "";
    sources = [];
    questions = [];
    steps = createSteps(actions.say);
    body = make("div", { className: "chat-text" });
    drawText = createText(body);
    theirs.replaceChildren(make("h2", { className: "chat-who" }, words.answer), steps.element, body);
  };
  const draw = (isWriting: boolean) => {
    frame = 0;
    drawText(text, sources, isWriting);
  };

  return {
    element,
    mine,
    theirs,
    draft,
    askedAt,
    start,
    read: () => text,
    add(event: ChatEvent) {
      if (event.type === "step") steps.add(event.step);
      else if (event.type === "questions") questions = event.questions.slice(0, 3);
      else {
        if (event.type === "sources") sources = event.sources.filter(({ url }) => /^https?:\/\//.test(url) && URL.canParse(url));
        else {
          if (!text && event.text.trim()) steps.finish(sources.length);
          text += event.text;
        }
        frame ||= requestAnimationFrame(() => draw(true)); // many small parts are drawn together
      }
    },
    finish(ending: Ending, answeredAt = new Date()) {
      cancelAnimationFrame(frame);
      draw(false);
      steps.finish(sources.length);
      if (ending.kind !== "done") {
        const reason = ending.kind === "failed" ? ending.reason : words.stopped;
        const again = make("button", { className: "button button-small", type: "button" }, make("span", {}, words.again));
        again.addEventListener("click", actions.onRetry);
        theirs.append(make("div", { className: "chat-end" }, make("span", { className: "quiet" }, reason), again));
        actions.say(reason);
      } else actions.say(plainText(body));
      if (ending.kind === "failed") return;
      if (sources.length) theirs.append(sourceList(sources));
      if (text) theirs.append(answerActions(ending.kind === "done", answeredAt));
      if (questions.length && ending.kind === "done") theirs.append(nextQuestions());
    },
  };

  function answerActions(isDone: boolean, at: Date) {
    const rates = actions.onRate
      ? (["good", "bad"] as const).map((rate) =>
          small(rate, rate === "good" ? words.good : words.bad, (button) => {
            const isOn = button.getAttribute("aria-pressed") !== "true";
            for (const other of rates) other.setAttribute("aria-pressed", "false");
            button.setAttribute("aria-pressed", String(isOn));
            actions.onRate?.(isOn ? rate : null, text);
          }),
        )
      : [];
    for (const rate of rates) rate.setAttribute("aria-pressed", "false");
    return make(
      "div",
      { className: "chat-actions" },
      copy(() => text),
      small("reply", words.reply, () => actions.onReply(theirs, plainText(body))),
      ...rates,
      ...(isDone ? [small("again", words.again, actions.onRetry)] : []),
      timeOf(at),
    );
  }

  function nextQuestions() {
    const rows = questions.map((question) => {
      const row = make("button", { className: "chat-next", type: "button", dir: "auto" }, question);
      row.addEventListener("click", () => actions.onAsk(question));
      return row;
    });
    return make("div", { className: "chat-questions" }, ...rows);
  }
}

function sourceList(sources: ChatSource[]) {
  const rows = sources.map(({ title, url }) => {
    const name = new URL(url).hostname.replace(/^www\./, "");
    return make(
      "li",
      {},
      make(
        "a",
        { href: url, target: "_blank", rel: "noopener noreferrer" },
        make("span", { dir: "auto" }, title),
        make("span", { className: "quiet" }, name),
      ),
    );
  });
  return make(
    "details",
    { className: "chat-sources" },
    make("summary", {}, chatIcon("search", 18), make("span", {}, countSources(sources.length)), icon("down", 16)),
    make("ol", {}, ...rows),
  );
}
