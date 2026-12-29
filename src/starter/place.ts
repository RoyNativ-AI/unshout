import { isOutside, need } from "../shared/dom.ts";

export const PHONE = matchMedia("(max-width: 767px)");
export const GAP = 8;
const EDGE = 12;
const PANEL_INSET = 19; // border, panel padding and option padding
const RANGE_WIDTH = 340;

export function place(panel: HTMLElement, trigger: HTMLElement) {
  panel.style.cssText = "";
  if (PHONE.matches && !panel.hasAttribute("data-attached")) return;
  const box = trigger.getBoundingClientRect();
  // In a form card the options line up with the value. A separate field lines up with its own border.
  const inRow = trigger.closest(".form-row");
  const inset = inRow ? need(panel, ".option-label").getBoundingClientRect().left - panel.getBoundingClientRect().left : 0;
  const least = panel.matches(".range-panel") ? RANGE_WIDTH : 0;
  const width = Math.max(least, box.width + inset + (inRow ? PANEL_INSET : 0));
  panel.style.width = `${width}px`;
  const height = panel.offsetHeight;
  const fitsBelow = box.bottom + GAP + height + EDGE <= innerHeight;
  const top = fitsBelow ? box.bottom + GAP : Math.max(EDGE, box.top - GAP - height);
  panel.style.left = `${Math.min(Math.max(EDGE, box.left - inset), innerWidth - width - EDGE)}px`;
  panel.style.top = `${top}px`;
}

// The browser reports an open panel one frame late. Until place() runs, keep it unseen, so it never flashes in the corner.
export function prepare(panel: HTMLElement, trigger: HTMLElement) {
  panel.toggleAttribute("data-attached", Boolean(trigger.closest("dialog"))); // in a popup the list stays at its field (A33)
  if (!PHONE.matches || panel.hasAttribute("data-attached")) panel.style.visibility = "hidden";
}

// Keeps an open panel beside its trigger when the page moves
export function follow(panel: HTMLElement, trigger: HTMLElement) {
  const update = () => {
    if (panel.matches(":popover-open")) place(panel, trigger);
  };
  addEventListener("resize", update);
  addEventListener("scroll", (event) => isOutside(event, panel) && update(), true);
}
