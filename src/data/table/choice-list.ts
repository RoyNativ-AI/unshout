import { byKey, indexOfFocused, need } from "../../shared/dom.ts";
import { createListSearch, LONG } from "../../shared/list-search.ts";
import { make } from "../make.ts";
import type { CellValue, TableColumn } from "../types.ts";
import { labelOfChoice } from "./option-label.ts";

const GAP = 6;
const EDGE = 12;
const PHONE = matchMedia("(max-width: 767px)"); // there the keyboard would cover the list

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

  const open = (beside: HTMLElement, column: TableColumn, current: CellValue | null, done: (name: string) => void) => {
    anchor = beside;
    const options = (column.choices ?? []).map((name) => {
      const option = make(
        "div",
        { className: "option", role: "option", tabIndex: -1, "aria-selected": name === current },
        ...labelOfChoice(name, column),
      );
      option.addEventListener("click", () => {
        panel.hidePopover();
        done(name);
      });
      return option;
    });
    const isLong = options.length > LONG;
    const search = isLong
      ? createListSearch({
          options,
          labelOf: ({ textContent }) => textContent ?? "",
          choose: (option) => option.click(),
          listProps: { "aria-label": column.label },
        })
      : null;
    panel.setAttribute("role", search ? "dialog" : "listbox");
    panel.toggleAttribute("data-long", isLong);
    panel.replaceChildren(...(search?.parts ?? options));
    panel.style.minHeight = "";
    panel.showPopover();
    place(beside);
    if (search) panel.style.minHeight = `${panel.offsetHeight}px`; // it stays in place while the list gets shorter
    const chosen = panel.querySelector<HTMLElement>("[aria-selected='true']");
    search?.mark(chosen);
    (search && !PHONE.matches ? search.input : (chosen ?? need(panel, ".option"))).focus({ focusVisible: false });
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
