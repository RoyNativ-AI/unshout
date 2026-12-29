import type { Page } from "../../types.ts";

const FIELD =
  "input:not([type='checkbox'], [type='radio'], [type='range'], [type='hidden'], [type='file'], [type='button'], [type='submit']), textarea, select, .select-trigger, [role='combobox']";
const LISTED =
  /\b(table|base|sheet|spreadsheet|worksheet|channel|calendar|database|folder|workspace|project|board|bucket|repository)\b.{0,12}\b(id|name|key)\b/i;
const MAKES_NEW = /\b(new|create|add|rename)\b/i;

const nameOf = (field: Element) => {
  const labels = field instanceof HTMLInputElement ? [...(field.labels ?? [])].map((label) => label.textContent) : [];
  return [field.getAttribute("aria-label"), ...labels, field.getAttribute("placeholder")].filter(Boolean).join(" ");
};

// A service that is connected can list its own tables and sheets
export function checkTypedChoices({ visible, add }: Page) {
  for (const field of visible.filter((element) => element.matches("input[type='text'], input:not([type])"))) {
    const name = nameOf(field);
    if (!LISTED.test(name) || field.hasAttribute("list") || field.getAttribute("role") === "combobox") continue;
    const around = field.closest("form, dialog, section")?.querySelector("h1, h2, h3, [type='submit']")?.textContent ?? "";
    if (MAKES_NEW.test(`${name} ${around}`)) continue;
    add("warning", "A55", field, `"${name.trim().slice(0, 40)}" is typed by hand, show the real ones in a dropdown`);
  }
}

const LONG = 8;

// A list that is open now, or the browser's own list. Closed ones are opened in ../../jobs.ts.
export function checkLongLists({ visible, add }: Page) {
  const report = (element: Element, count: number) =>
    add("error", "A69", element, `${count} choices and no search, put a search at the top of the list`);
  for (const element of visible) {
    if (element instanceof HTMLSelectElement && element.options.length > LONG) report(element, element.options.length);
    if (!element.matches("[role='listbox']")) continue;
    const count = element.querySelectorAll("[role='option']").length;
    const around = element.closest("[role='dialog'], dialog, [popover]") ?? element.parentElement ?? element;
    const isTyped = element.id && document.querySelector(`input[aria-controls="${CSS.escape(element.id)}"]`);
    if (count > LONG && !isTyped && !around.querySelector("input:not([type='hidden'], [type='checkbox'], [type='radio'])"))
      report(element, count);
  }
}

// Boxes under each other, each with its own border and a gap after it
export function checkConnectedFields({ visible, add }: Page) {
  const groups = new Map<Element, Element[]>();
  for (const field of visible.filter((element) => element.matches(FIELD))) {
    const style = getComputedStyle(field);
    const hasBox = parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== "none" && parseFloat(style.borderLeftWidth) > 0;
    const form = field.closest("form, dialog, fieldset, section, main");
    if (hasBox && form && !field.closest("table, [role='grid'], [role='search']")) groups.set(form, [...(groups.get(form) ?? []), field]);
  }
  for (const fields of groups.values()) {
    let tower = 1;
    for (const [index, field] of fields.entries()) {
      const above = fields[index - 1]?.getBoundingClientRect();
      const box = field.getBoundingClientRect();
      const gap = above ? box.top - above.bottom : 0;
      tower = above && Math.abs(above.left - box.left) < 2 && Math.abs(above.width - box.width) < 2 && gap > 4 && gap < 80 ? tower + 1 : 1;
      if (tower !== 3) continue;
      add("warning", "A56", field, "Three or more separate boxes under each other, make them rows of one card");
      break;
    }
  }
}

export function checkRepeatedTitles({ visible, add }: Page) {
  const titles = visible.filter((element) => element.matches("h1, h2, h3, h4, legend, label, .label, [role='heading']"));
  for (const [index, title] of titles.entries()) {
    const before = titles[index - 1];
    const text = title.textContent.trim().toLowerCase();
    if (!before || !text || before.contains(title) || before.textContent.trim().toLowerCase() !== text) continue;
    const gap = title.getBoundingClientRect().top - before.getBoundingClientRect().bottom;
    if (gap > -4 && gap < 48)
      add("error", "A57", title, `"${title.textContent.trim().slice(0, 40)}" is written twice, one under the other`);
  }
}

// The open list of a dropdown has the width of its field
export function checkDropdownWidth({ visible, add }: Page) {
  for (const trigger of visible.filter((element) =>
    element.matches(
      "[aria-expanded='true'][aria-haspopup='listbox'], [role='combobox'][aria-expanded='true'], .select-trigger[aria-expanded='true']",
    ),
  )) {
    const panel: Element | null | undefined =
      document.getElementById(trigger.getAttribute("aria-controls") ?? "") ??
      (trigger instanceof HTMLButtonElement ? (trigger.popoverTargetElement as Element | null) : null) ??
      trigger.parentElement?.querySelector("[role='listbox']");
    if (!(panel instanceof HTMLElement) || !visible.includes(panel) || trigger.closest("table, [role='grid']")) continue;
    const list = panel.getBoundingClientRect();
    if (innerWidth - list.width <= 24) continue; // a sheet from the bottom
    const isSame = (element: Element) => {
      const box = element.getBoundingClientRect();
      return Math.abs(box.left - list.left) <= 1.5 && Math.abs(box.width - list.width) <= 1.5;
    };
    // The field can be the trigger itself, or the row or box around it
    if ([trigger, trigger.parentElement, trigger.parentElement?.parentElement].some((element) => element && isSame(element))) continue;
    const field = trigger.closest(".form-row") ?? trigger;
    add(
      "warning",
      "A1",
      panel,
      `The open list is ${Math.round(list.width)}px wide and its field ${Math.round(field.getBoundingClientRect().width)}px, make them the same`,
    );
  }
}
