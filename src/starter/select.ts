import { byKey, closest, indexOfFocused, need } from "../shared/dom.ts";
import { follow, PHONE, place, prepare } from "./place.ts";

const labelOf = (option: Element) => need(option, ".option-label").textContent.trim();

export function setUpSelect(root: HTMLElement) {
  const trigger = need<HTMLButtonElement>(root, ".select-trigger");
  const value = need(root, ".select-value");
  const field = root.querySelector<HTMLInputElement>("input[type=hidden]");
  const panel = need(root, ".select-panel");
  const options = [...panel.querySelectorAll<HTMLElement>(".option")];
  const enabled = options.filter((option) => option.getAttribute("aria-disabled") !== "true");
  panel.dataset.title = root.querySelector(".label")?.textContent.trim() ?? "";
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
    const now = indexOfFocused(enabled);
    const last = enabled.length - 1;
    const target = byKey(event, { ArrowDown: Math.min(now + 1, last), ArrowUp: Math.max(now - 1, 0), Home: 0, End: last });
    if (target !== undefined) {
      event.preventDefault();
      enabled[target]?.focus();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(document.activeElement);
    } else if (event.key === "Tab") {
      panel.hidePopover();
    } else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      typed = event.timeStamp - typedAt < 600 ? typed + event.key.toLowerCase() : event.key.toLowerCase();
      typedAt = event.timeStamp;
      enabled.find((option) => labelOf(option).toLowerCase().startsWith(typed))?.focus();
    }
  };

  const enter = () => {
    if (panel.contains(document.activeElement)) return;
    place(panel, trigger);
    (enabled.find((option) => option.getAttribute("aria-selected") === "true") ?? enabled[0])?.focus({ preventScroll: PHONE.matches });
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
