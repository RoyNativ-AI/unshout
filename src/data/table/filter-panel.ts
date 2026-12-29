import { need } from "../../shared/dom.ts";
import { createListSearch, LONG } from "../../shared/list-search.ts";
import { make } from "../make.ts";
import type { TableColumn } from "../types.ts";
import { BACK, CHOICE, DATE, FORWARD, MONEY, MONTH, SORT_DOWN, SORT_UP, TEXT, TODAY, WEEK } from "./icons.ts";
import { labelOfChoice, labelWithIcon } from "./option-label.ts";
import { describeFilter, isEmpty, PERIODS } from "./query.ts";
import type { Filter, TableState } from "./state.ts";

const PHONE = matchMedia("(max-width: 767px)");
const GAP = 6;
const EDGE = 12;
const TALLEST = 560; // the same as in table.css
const SAME_PRESS = 300; // milliseconds
const ORDER: Record<TableColumn["type"], [up: string, down: string]> = {
  text: ["A to Z", "Z to A"],
  choice: ["First to last", "Last to first"],
  money: ["Lowest first", "Highest first"],
  date: ["Oldest first", "Newest first"],
};

const TYPE_ICONS: Record<TableColumn["type"], string> = { text: TEXT, choice: CHOICE, money: MONEY, date: DATE };
const PERIOD_ICONS: Record<string, string> = { Today: TODAY, "Last 7 days": WEEK, "Last 30 days": MONTH };

function optionOf(label: HTMLElement[], press: () => void) {
  const option = make("button", { className: "option", type: "button" }, ...label);
  option.addEventListener("click", press);
  return option;
}

function toggleOf(label: HTMLElement[], isOn: boolean, press: () => void) {
  const option = optionOf(label, press);
  option.setAttribute("aria-pressed", String(isOn));
  return option;
}

// Sorting and filtering for one column. On a phone the same panel is a sheet, with the list of columns first.
export function createFilterPanel(root: HTMLElement, columns: TableColumn[], state: TableState, render: () => void) {
  const panel = make("div", { className: "select-panel filter-panel", popover: "auto", role: "dialog" });
  root.append(panel);
  let anchor: HTMLElement | null = null;
  let closedAt = -Infinity;

  const setFilter = ({ key }: TableColumn, filter: Filter | null) => {
    if (!filter || isEmpty(filter)) state.filters.delete(key);
    else state.filters.set(key, filter);
    render();
  };

  const sortingFor = ({ key, type }: TableColumn, again: (focused: number) => void) =>
    ORDER[type].map((text, index) => {
      const isDown = index === 1;
      const isOn = state.sort?.key === key && state.sort.isDown === isDown;
      return toggleOf(labelWithIcon(text, isDown ? SORT_DOWN : SORT_UP), isOn, () => {
        state.sort = isOn ? null : { key, isDown };
        render();
        again(index);
      });
    });

  const choicesFor = (column: TableColumn, again: (focused: number) => void) => {
    const filter = state.filters.get(column.key);
    const isChoice = column.type === "choice";
    const names = isChoice ? (column.choices ?? []) : Object.keys(PERIODS);
    return names.map((name, index) => {
      const isOn = filter instanceof Set ? filter.has(name) : filter === name;
      const label = isChoice ? labelOfChoice(name, column) : labelWithIcon(name, PERIOD_ICONS[name]);
      return toggleOf(label, isOn, () => {
        if (isChoice) {
          const chosen = new Set(filter instanceof Set ? filter : []);
          if (!chosen.delete(name)) chosen.add(name);
          setFilter(column, chosen);
        } else setFilter(column, isOn ? null : name);
        again(ORDER[column.type].length + index);
      });
    });
  };

  const inputsFor = (column: TableColumn, changed: () => void) => {
    const filter = state.filters.get(column.key);
    const isText = column.type === "text";
    const inputs = (isText ? ["Contains"] : ["From", "To"]).map((name, index) => {
      const value = typeof filter === "string" ? filter : Array.isArray(filter) ? (filter[index] ?? "") : "";
      const input = make("input", {
        className: "input",
        id: `filter-${column.key}-${index}`,
        inputMode: isText ? "text" : "decimal",
        value,
      });
      return { name, input };
    });
    const amountOf = (text = "") => (text === "" || Number.isNaN(Number(text)) ? undefined : Number(text));
    const read = () => {
      const [first, second] = inputs.map(({ input }) => input.value.trim());
      setFilter(column, isText ? first : [amountOf(first), amountOf(second)]);
      changed();
    };
    for (const { input } of inputs) input.addEventListener("input", read);
    const rows = inputs.map(({ name, input }) => make("div", { className: "form-row" }, make("label", { htmlFor: input.id }, name), input));
    return make("div", { className: "form-card" }, ...rows);
  };

  const backButton = () => {
    const back = make("button", { className: "icon-button icon-button-plain", type: "button", "aria-label": "Back to the columns" });
    back.innerHTML = BACK;
    back.addEventListener("click", showColumns);
    return back;
  };

  const showColumn = (column: TableColumn, hasBack: boolean) => {
    // Drawn anew after every press, with the same words in the search and the same place in the list
    const again = (focused: number) => {
      const isTyping = document.activeElement === search?.input;
      const [text, scrolled] = [search?.input.value, search?.list.scrollTop ?? 0];
      const next = showColumn(column, hasBack);
      const option = panel.querySelectorAll<HTMLElement>(".option")[focused];
      if (text) next?.search(text);
      if (next) next.list.scrollTop = scrolled;
      if (isTyping) {
        next?.input.focus();
        next?.mark(option);
      } else option.focus({ focusVisible: false, preventScroll: Boolean(next) });
    };
    const clear = make("button", { className: "button", type: "button" }, make("span", {}, "Clear filter"));
    const updateClear = () => {
      clear.hidden = !state.filters.has(column.key);
    };
    clear.addEventListener("click", () => {
      setFilter(column, null);
      again(0);
    });
    updateClear();
    const hasChoices = column.type === "choice" || column.type === "date";
    const choices = hasChoices ? choicesFor(column, again) : [];
    const search =
      choices.length > LONG
        ? createListSearch({
            options: choices,
            labelOf: ({ textContent }) => textContent ?? "",
            choose: (option) => option.click(),
            listProps: { role: "group" },
          })
        : null;
    panel.setAttribute("aria-label", `Sort and filter, ${column.label}`);
    panel.replaceChildren(
      make("div", { className: "filter-top" }, ...(hasBack ? [backButton()] : []), make("strong", {}, column.label)),
      ...sortingFor(column, again),
      make("span", { className: "filter-name" }, "Show only"),
      ...(search?.parts ?? (hasChoices ? choices : [inputsFor(column, updateClear)])),
      clear,
    );
    return search;
  };

  const showColumns = () => {
    const options = columns.map((column) => {
      const option = optionOf(labelWithIcon(column.label, column.icon ?? TYPE_ICONS[column.type]), () => {
        showColumn(column, true);
        need(panel, "button").focus({ focusVisible: false });
      });
      option.append(make("span", { className: "quiet" }, describeFilter(state.filters.get(column.key))));
      option.insertAdjacentHTML("beforeend", FORWARD);
      return option;
    });
    panel.setAttribute("aria-label", "Sort and filter");
    panel.replaceChildren(make("div", { className: "filter-top" }, make("strong", {}, "Sort and filter")), ...options);
  };

  const open = (button: HTMLElement) => {
    panel.showPopover({ source: button });
    panel.style.cssText = "";
    if (!PHONE.matches) {
      const box = button.getBoundingClientRect();
      panel.style.left = `${Math.max(EDGE, Math.min(box.left, innerWidth - panel.offsetWidth - EDGE))}px`;
      const top = box.bottom + GAP;
      panel.style.top = `${top}px`;
      const room = innerHeight - top - EDGE;
      if (room < TALLEST) panel.style.maxHeight = `${room}px`;
    }
    need(panel, "button").focus({ focusVisible: false });
  };

  // The page would close the panel on the press and open it again on the release, so a second press only closes it.
  panel.addEventListener("beforetoggle", (event) => {
    if (event.newState === "closed") closedAt = performance.now();
  });
  const toggle = (button: HTMLElement, fill: () => void) => {
    if (anchor === button && performance.now() - closedAt < SAME_PRESS) return;
    anchor = button;
    fill();
    open(button);
  };

  return {
    toggleAll: (button: HTMLElement) => toggle(button, showColumns),
    toggleColumn: (button: HTMLElement, column: TableColumn) => toggle(button, () => showColumn(column, false)),
  };
}
