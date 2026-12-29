import { make } from "../data/make.ts";
import { haptic } from "../shared/haptic.ts";
import { type IconName, icon } from "../shared/icons.ts";

type Child = Node | string;

export const group = (title: string, ...children: Child[]) =>
  make("div", { className: "group" }, ...(title ? [make("h3", { className: "group-title" }, title)] : []), ...children);
export const note = (text = "") => make("p", { className: "group-note" }, text);
export const rows = (...items: Child[]) => make("ul", { className: "rows" }, ...items);
export const fact = (name: string, value: Child) => make("li", {}, make("span", {}, name), make("span", { className: "quiet" }, value));

// A row that opens a deeper screen
export function link(start: Node, name: string, value: string, screen: string, onPress?: () => void) {
  const button = make(
    "button",
    { className: "row", type: "button", "data-go": screen },
    start,
    make("span", {}, name),
    ...(value ? [make("span", { className: "quiet" }, value)] : []),
    ...(value || screen !== "add-card" ? [icon("next", 18)] : []),
  );
  if (onPress) button.addEventListener("click", onPress);
  return make("li", { className: "row-link" }, button);
}

export function button(text: string, onPress: (button: HTMLButtonElement) => void, look = "") {
  const element = make("button", { className: `button ${look}`.trim(), type: "button" }, make("span", {}, text));
  element.addEventListener("click", () => onPress(element));
  return element;
}

export function screen(name: string, title: string, back: { name: string; icon: IconName; label: string } | null) {
  const content = make("div", { className: "screen-body" });
  const side = back
    ? make("button", { className: "icon-button", type: "button", "data-go": back.name, "aria-label": back.label }, icon(back.icon, 18))
    : make(
        "button",
        { className: "icon-button", type: "button", "data-close": "", "aria-label": `Close ${title.toLowerCase()}` },
        icon("close"),
      );
  const element = make(
    "section",
    { className: "screen", "data-screen": name, hidden: true },
    make("header", { className: "screen-top" }, side, make("h2", {}, title)),
    content,
  );
  return { element, fill: (...children: Child[]) => content.replaceChildren(...children) };
}

// The button says what is happening while it waits, and a problem is written beside it
export async function run(element: HTMLButtonElement, busyText: string, problem: HTMLElement, task: () => Promise<unknown>) {
  if (element.ariaBusy === "true") return;
  const label = element.querySelector("span") ?? element;
  const text = label.textContent;
  element.ariaBusy = "true";
  label.textContent = busyText;
  problem.textContent = "";
  try {
    await task();
    haptic("success");
  } catch (error) {
    haptic("error");
    problem.textContent = error instanceof Error ? error.message : "Something went wrong. Try again.";
  } finally {
    element.ariaBusy = null;
    label.textContent = text;
  }
}

export const problemLine = () => make("p", { className: "group-note error", role: "alert" });
