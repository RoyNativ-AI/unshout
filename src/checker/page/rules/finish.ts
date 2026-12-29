import type { Page } from "../../types.ts";
import { toRgba } from "../color.ts";
import { describe, isVisible, ownText, wordBoxes } from "../dom.ts";

// Small things that make a finished page look unfinished
export const hasBox = (element: Element) => {
  const { borderTopWidth, borderBottomWidth, borderLeftWidth, borderTopColor, backgroundColor, borderTopLeftRadius } =
    getComputedStyle(element);
  const isBordered =
    [borderTopWidth, borderBottomWidth, borderLeftWidth].every((width) => parseFloat(width) > 0) && toRgba(borderTopColor)[3] > 0.02;
  return isBordered || (toRgba(backgroundColor)[3] > 0.02 && parseFloat(borderTopLeftRadius) > 0);
};

// Cards beside each other end on the same line
export function checkCardHeights({ visible, add }: Page) {
  const MIN = 120; // pixels. Smaller boxes are buttons, badges and message bubbles
  for (const parent of visible) {
    if (!/grid|flex/.test(getComputedStyle(parent).display)) continue;
    const cards = [...parent.children].filter((child) => {
      const { width, height } = child.getBoundingClientRect();
      return width >= MIN && height >= MIN / 2 && isVisible(child) && !child.matches("button, a, input, img, svg, video") && hasBox(child);
    });
    for (const [index, card] of cards.entries()) {
      const before = cards[index - 1]?.getBoundingClientRect();
      const box = card.getBoundingClientRect();
      if (!before || Math.abs(before.top - box.top) > 2 || box.left < before.right) continue;
      // One tall card may stand beside two that share its height
      const column = (one: DOMRect) =>
        cards.map((other) => other.getBoundingClientRect()).filter(({ left }) => Math.abs(left - one.left) < 2);
      const endOf = (one: DOMRect) =>
        Math.max(
          ...column(one)
            .filter(({ top }) => top < Math.max(before.bottom, box.bottom))
            .map(({ bottom }) => bottom),
        );
      if (Math.abs(endOf(before) - endOf(box)) <= 2) continue;
      const difference = Math.round(Math.abs(before.height - box.height));
      if (difference > 2) add("error", "A5", card, `This card and the one beside it have different heights, ${difference}px apart`);
    }
  }
}

// The browser's own box around a field or a button, as if nobody designed it
export function checkPlainControls({ visible, add }: Page) {
  const look = (element: Element) => {
    const { borderTopStyle, borderTopWidth, borderTopColor, borderTopLeftRadius, backgroundColor } = getComputedStyle(element);
    return [borderTopStyle, borderTopWidth, borderTopColor, borderTopLeftRadius, backgroundColor].join();
  };
  const plain = new Map<string, string>();
  const plainLook = (element: Element) => {
    const type = element.getAttribute("type") ?? "";
    const key = `${element.localName} ${type}`;
    const known = plain.get(key);
    if (known) return known;
    const copy = document.createElement(element.localName);
    if (type) copy.setAttribute("type", type);
    copy.style.cssText = "all: revert; position: fixed; visibility: hidden";
    document.body.append(copy);
    const own = look(copy);
    copy.remove();
    plain.set(key, own);
    return own;
  };
  const CONTROLS =
    "input:not([type='checkbox'], [type='radio'], [type='range'], [type='file'], [type='color'], [type='image']), textarea, select, button";
  for (const control of visible.filter((element) => element.matches(CONTROLS)))
    if (look(control) === plainLook(control)) add("error", "A67", control, "This control has the look of the browser, and no design");
}

const isArrow = (element: Element | null | undefined) => {
  const box = element?.getBoundingClientRect();
  return Boolean(element?.matches("svg") && box && box.width <= 24 && box.height <= 24);
};

// The arrow of a dropdown stands at the end of its field, not after the last word
export function checkDropdownArrows({ visible, add }: Page) {
  const FAR = 28; // pixels
  for (const field of visible.filter((element) =>
    element.matches("[aria-haspopup='listbox'], [role='combobox']:not(input), .select-trigger, button[aria-expanded]"),
  )) {
    const arrow = [...field.querySelectorAll("svg")].at(-1);
    const words = wordBoxes(field);
    if (!arrow || !isArrow(arrow) || !words.length) continue;
    const isRtl = getComputedStyle(field).direction === "rtl";
    const [box, icon] = [field.getBoundingClientRect(), arrow.getBoundingClientRect()];
    const isAfterWords = isRtl
      ? icon.right <= Math.min(...words.map(({ left }) => left)) + 2
      : icon.left >= Math.max(...words.map(({ right }) => right)) - 2;
    const gap = Math.round(isRtl ? icon.left - box.left : box.right - icon.right);
    if (isAfterWords && gap > FAR)
      add("warning", "A67", field, `The arrow follows the words, and ${gap}px stay empty after it. Put it at the end of the field`);
  }
}

// A name and its field start on the same line. A sign such as $ belongs inside the field.
export function checkFieldStart({ visible, add }: Page) {
  const MAX_LENGTH = 3;
  for (const field of visible.filter((element) => element.matches("input, select, [role='combobox'], [aria-haspopup='listbox']"))) {
    const sign = field.previousElementSibling;
    if (!sign || !isVisible(sign) || !hasBox(field) || sign.matches("label, button, svg, input")) continue;
    const text = sign.textContent?.trim() ?? "";
    const [a, b] = [sign.getBoundingClientRect(), field.getBoundingClientRect()];
    const isBeside = a.bottom > b.top && a.top < b.bottom && (a.right <= b.left + 1 || a.left >= b.right - 1);
    if (text && text.length <= MAX_LENGTH && !/^\d/.test(text) && isBeside)
      add("warning", "A67", field, `"${text}" stands outside the field and pushes it off the line of its name, put it inside`);
  }
}

// An icon beside a title has air
export function checkGluedIcons({ visible, add }: Page) {
  const LEAST = 3; // pixels
  for (const title of visible.filter(
    (element) => element.matches("h1, h2, h3, h4, label, legend, th, dt, p, span, button, a") && ownText(element),
  )) {
    const icon = [...title.children]
      .map((child) => (child.matches("svg") ? child : child.querySelector(":scope > svg")))
      .find((svg) => svg && isVisible(svg));
    if (!icon) continue;
    const box = icon.getBoundingClientRect();
    const near = wordBoxes(title).filter(({ top, bottom }) => bottom > box.top && top < box.bottom);
    const gaps = near.map(({ left, right }) => Math.max(box.left - right, left - box.right)).filter((gap) => gap > -4);
    const gap = Math.min(...gaps);
    if (gaps.length && gap < LEAST) add("warning", "A67", title, "The icon touches the words beside it, leave 6 to 8px");
  }
}

// After a menu opens, something may lie over it, such as the dark layer behind it. It looks fine and cannot be pressed.
// A style such as display: grid also opens what is closed. It lies on the page, and nobody asked for it.
export function checkClosedPopups({ visible, add }: Page) {
  const open = visible.find((element) => element.matches("dialog:not([open]), [popover]:not(:popover-open)"));
  if (open) add("error", "A67", open, "It is closed and still seen, a display style of the page opens it");
}

export function checkCoveredControls({ visible, add }: Page) {
  const layers = visible.filter((element) => element.matches("dialog[open], [popover]:popover-open, [role='dialog'], [aria-modal='true']"));
  const opened = visible.filter((element) => element.matches("[aria-expanded='true'][aria-controls]"));
  const panels = [...layers, ...opened.flatMap((button) => document.getElementById(button.getAttribute("aria-controls") ?? "") ?? [])];
  const top = panels.at(-1);
  if (!top) return;
  for (const control of visible.filter((element) => top.contains(element) && element.matches("a, button, input, select, textarea"))) {
    const { left, top: start, width, height } = control.getBoundingClientRect();
    const [x, y] = [left + width / 2, start + height / 2];
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
    const over = document.elementFromPoint(x, y);
    if (!over || top.contains(over) || over.contains(top)) continue;
    if (getComputedStyle(control).pointerEvents === "none") continue;
    add("error", "A67", control, `It cannot be pressed, ${describe(over)} lies over it`);
    return;
  }
}
