import type { Part } from "../types.ts";
import { describe, isDecorative, isVisible, ownText } from "./dom.ts";

const DATE = /\b(today|yesterday|last \d+|last (hour|week|month|year)|this (week|month|year)|between dates|date range)\b/i;
const FIELD =
  "input:not([type]), input:is([type='text'], [type='email'], [type='search'], [type='password'], [type='number'], [type='tel']), textarea";

const hasFill = (element: Element) => !/^(transparent|rgba\(.*, 0\))$/.test(getComputedStyle(element).backgroundColor);

function kindOf(element: HTMLElement): string | null {
  const isButton = element.matches("button, [role='button'], [role='combobox'], select");
  const words = `${element.innerText ?? ""} ${element.getAttribute("aria-label") ?? ""}`;
  if (element.matches("input[type='date'], input[type='datetime-local'], input[type='month']")) return "Date control";
  if (isButton && DATE.test(words) && words.length < 60 && !element.closest("[role='menu'], [role='listbox'], dialog"))
    return "Date control";
  if (element.matches("select, [role='combobox'], button[aria-haspopup='listbox']")) return "Dropdown";
  if (element.matches(FIELD)) return element.localName === "textarea" ? null : "Field";
  if (isButton && element.innerText?.trim() && hasFill(element)) return "Button";
  if (element.localName === "h1") return "Page title";
  if (element.localName === "th") return "Table header";
  return null;
}

// How the shared parts of a page look, so pages of one product can be compared
export function collectParts(): Part[] {
  const parts: Part[] = [];
  for (const element of document.body.querySelectorAll<HTMLElement>("*")) {
    const kind = kindOf(element);
    if (!kind || !isVisible(element) || isDecorative(element)) continue;
    if (element.closest("table")?.parentElement?.clientWidth === 1) continue; // only for screen readers
    const text = [element, ...element.querySelectorAll("*")].find((node) => ownText(node)) ?? element;
    if (kind === "Table header" && !ownText(text)) continue;
    const { fontSize, fontWeight, fontFamily } = getComputedStyle(text);
    const { height } = element.getBoundingClientRect();
    const corner = Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, height / 2);
    const isText = kind === "Page title" || kind === "Table header";
    const font = fontFamily.split(",")[0].replace(/["']/g, "").trim();
    const shape = isText ? "" : `${Math.round(height)}px high, ${Math.round(corner)}px corners, `;
    parts.push({ kind, where: describe(element), look: `${shape}${Math.round(parseFloat(fontSize))}px ${font} ${fontWeight}` });
  }
  return parts;
}
