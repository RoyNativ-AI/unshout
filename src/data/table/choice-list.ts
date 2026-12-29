import { byKey, indexOfFocused, need } from "../../shared/dom.ts";
import { make } from "../make.ts";
import type { CellValue, TableColumn } from "../types.ts";

const GAP = 6;
const EDGE = 12;

// A list of choices that opens beside a cell or a button
export function createChoiceList(root: HTMLElement) {
  const panel = make("div", { className: "select-panel choice-panel", popover: "auto", role: "listbox" });
  panel.dataset.attached = "";
  root.append(panel);
  let anchor: HTMLElement | null = null;

  const close = () => {
    if (panel.matches(":popover-open")) panel.hidePopover();
  };

  const place = (beside: HTMLElement) => {
    const box = beside.getBoundingClientRect();
    const isBelow = box.bottom + panel.offsetHeight + GAP + EDGE < innerHeight;
    panel.style.left = `${Math.max(EDGE, Math.min(box.left, innerWidth - panel.offsetWidth - EDGE))}px`;
    panel.style.top = `${isBelow ? box.bottom + GAP : box.top - panel.offsetHeight - GAP}px`;
  };

  const open = (beside: HTMLElement, { choices = [], tones }: TableColumn, current: CellValue | null, done: (name: string) => void) => {
    anchor = beside;
    panel.replaceChildren(
      ...choices.map((name) => {
        const label = make("span", { className: `option-label${tones ? " status" : ""}`, "data-tone": tones?.[name] ?? "" }, name);
        const option = make("div", { className: "option", role: "option", tabIndex: -1, "aria-selected": name === current }, label);
        option.addEventListener("click", () => {
          panel.hidePopover();
          done(name);
        });
        return option;
      }),
    );
    panel.showPopover();
    place(beside);
    (panel.querySelector<HTMLElement>("[aria-selected='true']") ?? need(panel, ".option")).focus({ focusVisible: false });
  };

  panel.addEventListener("keydown", (event) => {
    const options = [...panel.querySelectorAll<HTMLElement>(".option")];
    const at = indexOfFocused(options);
    const next = byKey(event, { ArrowDown: options[at + 1], ArrowUp: options[at - 1], Home: options[0], End: options.at(-1) });
    if (next) next.focus();
    else if (event.key === "Enter" || event.key === " ") options[at]?.click();
    else if (event.key === "Escape") {
      panel.hidePopover();
      anchor?.focus();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  });

  return { open, close };
}
