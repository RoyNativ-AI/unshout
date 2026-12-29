import type { Page } from "../../types.ts";

const NEAR = { from: 3, to: 16 }; // pixels. Closer is the same line, and farther is on purpose
const WIDE = 0.6; // of the screen

const mostCommon = (values: number[]) => {
  const count = (value: number) => values.filter((other) => Math.abs(other - value) < NEAR.from).length;
  return values.reduce((best, value) => (count(value) > count(best) ? value : best));
};

// The wide parts of a page, and the round buttons at its top, begin and end on the same two lines
export function checkPageLines({ visible, add }: Page) {
  if (visible.some((element) => element.matches("[role='log']"))) return; // a chat has its own lines, see chat.ts
  const isLoose = (element: Element) => {
    if (element.closest("dialog, [popover], [role='dialog'], [aria-hidden='true']")) return true;
    for (let node = element.parentElement; node && node !== document.body; node = node.parentElement)
      if (/auto|scroll/.test(getComputedStyle(node).overflowX) && node.scrollWidth > node.clientWidth + 1) return true; // it slides sideways
    return false;
  };
  const wide = visible.filter((element) => {
    const { left, right, width } = element.getBoundingClientRect();
    return width >= innerWidth * WIDE && left > 4 && right < document.documentElement.clientWidth - 4 && !isLoose(element);
  });
  const parts = wide.filter((element) => !wide.some((other) => other !== element && other.contains(element)));
  const corners = visible.filter((element) => {
    const { top, left, right } = element.getBoundingClientRect();
    const isAtSide = left < innerWidth * 0.2 || right > innerWidth * 0.8;
    return element.matches("button, a") && getComputedStyle(element).position === "fixed" && top < 100 && isAtSide && !isLoose(element);
  });
  if (!parts.length || parts.length + corners.length < 2) return;
  const boxes = parts.map((part) => part.getBoundingClientRect());
  const left = mostCommon(boxes.map((box) => box.left));
  const right = mostCommon(boxes.map((box) => box.right));
  for (const element of [...parts, ...corners]) {
    const box = element.getBoundingClientRect();
    const isCorner = corners.includes(element);
    const isStart = box.left < innerWidth / 2;
    const offsets = isCorner ? [isStart ? box.left - left : box.right - right] : [box.left - left, box.right - right];
    const off = offsets.map(Math.abs).find((offset) => offset >= NEAR.from && offset <= NEAR.to);
    if (off) add("warning", "A66", element, `It stands ${Math.round(off)}px off the line of the parts around it`);
  }
}
