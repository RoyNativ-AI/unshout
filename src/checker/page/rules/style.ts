import type { Page } from "../../types.ts";
import { isGradient, isNeon } from "../color.ts";
import { isDecorative, ownText } from "../dom.ts";

// The color of another company around its own logo, such as the yellow of a carrier
const isBrandTile = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();
  return Math.max(width, height) <= 80 && !element.textContent?.trim() && element.querySelector("img") !== null;
};

export function checkStyles({ visible, add }: Page) {
  const neon = new Map<string, Element[]>();
  for (const element of visible) {
    const style = getComputedStyle(element);
    const layers = [style, getComputedStyle(element, "::before"), getComputedStyle(element, "::after")];
    if (layers.some((layer, i) => (i === 0 || layer.content !== "none") && isGradient(layer.backgroundImage))) {
      add("error", "A11", element, "Gradient background");
    }
    const colors = [style.backgroundColor];
    if (ownText(element) || element.localName === "svg") colors.push(style.color);
    if (parseFloat(style.borderTopWidth) > 0) colors.push(style.borderTopColor);
    const bright = isBrandTile(element) ? undefined : colors.find(isNeon);
    if (bright) neon.set(bright, [...(neon.get(bright) ?? []), element]);
    if (element.localName === "select" && style.appearance !== "base-select") {
      add("warning", "A1", element, "Native select: the browser draws its open menu, so it does not match the design");
    }
    if (/^h[1-6]$/.test(element.localName) && Number(style.fontWeight) > 700) {
      add("warning", "C21", element, `Heading weight is ${style.fontWeight}`);
    }
    const animations = element.getAnimations().filter((animation) => animation.effect?.getTiming().iterations === Infinity);
    if (animations.length && !isDecorative(element)) add("warning", "C33", element, "Animation that never stops");
  }
  // One color is one decision, so it is one finding
  for (const [color, places] of neon)
    add("error", "A21", places[0], `Neon color ${color}${places.length > 1 ? `, here and in ${places.length - 1} more places` : ""}`);
}

export function checkSideStripes({ visible, add }: Page) {
  const MIN_STRIPE = 3;
  for (const element of visible) {
    if (element.closest("blockquote, pre, code, [aria-current], [aria-selected='true']")) continue;
    const style = getComputedStyle(element);
    const [left, right, top] = [style.borderLeftWidth, style.borderRightWidth, style.borderTopWidth].map((width) => parseFloat(width));
    const isStripe = Math.max(left, right) >= MIN_STRIPE && Math.min(left, right) < MIN_STRIPE && top < MIN_STRIPE;
    const channels = (left > right ? style.borderLeftColor : style.borderRightColor).match(/[\d.]+/g)?.map(Number) ?? [];
    const isColored = channels[3] !== 0 && Math.max(...channels.slice(0, 3)) - Math.min(...channels.slice(0, 3)) > 30;
    if (isStripe && isColored && element.getBoundingClientRect().height > 24) add("error", "C41", element, "Colored stripe on the side");
  }
}
