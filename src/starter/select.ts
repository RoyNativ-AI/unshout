import { make } from "../data/make.ts";
import { byKey, closest, indexOfFocused, need } from "../shared/dom.ts";
import { follow, PHONE, place, prepare } from "./place.ts";

const LONG = 8; // a longer list gets a search field

const labelOf = (option: Element) => need(option, ".option-label").textContent.trim();

export function setUpSelect(root: HTMLElement) {
  const trigger = need<HTMLButtonElement>(root, ".select-trigger");
  const value = need(root, ".select-value");
  const field = root.querySelector<HTMLInputElement>("input[type=hidden]");
  const panel = need(root, ".select-panel");
  const options = [...panel.querySelectorAll<HTMLElement>(".option")];
  const enabled = options.filter((option) => option.getAttribute("aria-disabled") !== "true");
  panel.dataset.title = root.querySelector(".label")?.textContent.trim() ?? "";
  const search = options.length > LONG ? addSearch(panel, options, trigger) : null;
  const shown = () => enabled.filter((option) => !option.hidden);
  let typed = "";
  let typedAt = 0;

  const choose = (option: Element | null) => {
    if (!(option instanceof HTMLElement) || !enabled.includes(option)) return;
    for (const item of options) item.setAttribute("aria-selected", String(item === option));
    value.textContent = labelOf(option);
    if (field) {
      field.value = option.dataset.value ?? value.textContent;
      field.dispatchEvent(new Event("change", { bubbles: true }));
    }
    panel.hidePopover();
  };

  const move = (event: KeyboardEvent) => {
    const items = shown();
    const now = indexOfFocused(items);
    const last = items.length - 1;
    const isTyping = event.target === search;
    if (isTyping && !["ArrowDown", "Enter", "Tab"].includes(event.key)) return;
    const target = byKey(event, { ArrowDown: Math.min(now + 1, last), ArrowUp: Math.max(now - 1, 0), Home: 0, End: last });
    if (target !== undefined) {
      event.preventDefault();
      items[target]?.focus();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(isTyping ? (items[0] ?? null) : document.activeElement);
    } else if (event.key === "Tab") {
      panel.hidePopover();
    } else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      typed = event.timeStamp - typedAt < 600 ? typed + event.key.toLowerCase() : event.key.toLowerCase();
      typedAt = event.timeStamp;
      enabled.find((option) => labelOf(option).toLowerCase().startsWith(typed))?.focus();
    }
  };

  const enter = () => {
    if (search) {
      search.value = "";
      search.dispatchEvent(new Event("input"));
      panel.style.minHeight = "";
    }
    if (panel.contains(document.activeElement)) return;
    place(panel, trigger);
    if (search) panel.style.minHeight = `${panel.offsetHeight}px`; // the panel stays in place while the list gets shorter
    const chosen = enabled.find((option) => option.getAttribute("aria-selected") === "true");
    if (search && chosen) chosen.scrollIntoView({ block: "center" });
    // On a phone the keyboard would cover the list, so the search waits for a press
    (search && !PHONE.matches ? search : (chosen ?? enabled[0]))?.focus({ preventScroll: true });
  };

  for (const option of options) option.tabIndex = -1;
  trigger.popoverTargetElement = panel;
  trigger.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    panel.showPopover();
    enter();
  });
  panel.addEventListener("beforetoggle", (event) => {
    trigger.setAttribute("aria-expanded", String(event.newState === "open"));
    if (event.newState === "open") prepare(panel, trigger);
  });
  panel.addEventListener("toggle", (event) => event.newState === "open" && enter());
  panel.addEventListener("keydown", move);
  panel.addEventListener("click", (event) => choose(closest(event, ".option")));
  follow(panel, trigger);
}

// A list may hold only options, so with a search field the panel becomes a small dialog around the list
function addSearch(panel: HTMLElement, options: HTMLElement[], trigger: HTMLElement) {
  const input = make("input", {
    className: "select-search",
    type: "search",
    placeholder: "Search",
    autocomplete: "off",
    "aria-label": "Search",
  });
  const nothing = make("p", { className: "select-nothing quiet", role: "status" });
  const name = panel.getAttribute("aria-labelledby");
  const list = make("div", { role: "listbox", ...(name ? { "aria-labelledby": name } : {}) }, ...options);
  panel.setAttribute("role", "dialog");
  trigger.setAttribute("aria-haspopup", "dialog");
  panel.replaceChildren(input, list, nothing);
  input.addEventListener("input", () => {
    const wanted = input.value.trim().toLowerCase();
    for (const option of options) option.hidden = !labelOf(option).toLowerCase().includes(wanted);
    nothing.textContent = options.some((option) => !option.hidden) ? "" : "Nothing found";
  });
  return input;
}
